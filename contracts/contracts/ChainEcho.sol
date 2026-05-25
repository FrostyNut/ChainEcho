// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ChainEcho {
    struct Post {
        address author;
        string content;
        uint256 likes;
        uint256 echoes; // reposts
        uint256 originalId; // 0 if original
        bool isEcho;
        uint256 timestamp;
    }

    Post[] public posts;
    mapping(uint256 => mapping(address => bool)) public hasLiked;
    mapping(uint256 => mapping(address => bool)) public hasEchoed;
    mapping(address => uint256[]) private myPosts;
    mapping(address => uint256[]) private myEchoes;

    function post(string calldata content) external returns (uint256) {
        uint256 id = posts.length;
        posts.push(Post(msg.sender, content, 0, 0, 0, false, block.timestamp));
        myPosts[msg.sender].push(id);
        return id;
    }

    function like(uint256 id) external {
        require(!hasLiked[id][msg.sender], "Already liked");
        hasLiked[id][msg.sender] = true;
        posts[id].likes++;
    }

    function echo(uint256 originalId) external returns (uint256) {
        require(!hasEchoed[originalId][msg.sender], "Already echoed");
        hasEchoed[originalId][msg.sender] = true;
        posts[originalId].echoes++;
        uint256 id = posts.length;
        posts.push(Post(msg.sender, posts[originalId].content, 0, 0, originalId, true, block.timestamp));
        myEchoes[msg.sender].push(id);
        myPosts[msg.sender].push(id);
        return id;
    }

    function getPost(uint256 id) external view returns (Post memory) { return posts[id]; }
    function getMyPosts() external view returns (uint256[] memory) { return myPosts[msg.sender]; }
    function getFeed(uint256 count) external view returns (Post[] memory) {
        uint256 total = posts.length;
        uint256 n = count > total ? total : count;
        Post[] memory result = new Post[](n);
        for (uint256 i = 0; i < n; i++) result[i] = posts[total - 1 - i];
        return result;
    }
    function totalPosts() external view returns (uint256) { return posts.length; }
}
